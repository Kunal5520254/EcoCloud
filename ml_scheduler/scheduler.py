import logging
import numpy as np
import pandas as pd
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple, Any
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score
import joblib
import os
import asyncio

from models import TaskRequest, TaskAssignment, MLModelInfo
from database import Database

logger = logging.getLogger(__name__)

class MLScheduler:
    """Machine Learning-based task scheduler for energy-efficient data center assignment"""
    
    def __init__(self, database: Database):
        self.db = database
        self.model: Optional[RandomForestRegressor] = None
        self.scaler: Optional[StandardScaler] = None
        self.feature_columns = [
            'cpu_usage', 'memory_usage', 'active_tasks', 'power_consumption',
            'task_cpu_requirement', 'task_memory_requirement', 'task_duration',
            'task_priority_encoded', 'task_type_encoded', 'hour_of_day'
        ]
        self.model_path = "/app/models/energy_scheduler_model.joblib"
        self.scaler_path = "/app/models/energy_scheduler_scaler.joblib"
        self.model_info = None
        
    async def initialize(self):
        """Initialize the ML scheduler"""
        try:
            # Try to load existing model
            if os.path.exists(self.model_path) and os.path.exists(self.scaler_path):
                await self._load_model()
                logger.info("Loaded existing ML model")
            else:
                # Train initial model with synthetic data
                await self._train_initial_model()
                logger.info("Trained initial ML model")
                
        except Exception as e:
            logger.error(f"Error initializing ML scheduler: {str(e)}")
            # Fallback to simple round-robin scheduling
            self.model = None
            self.scaler = None
    
    async def schedule_task(self, task: TaskRequest) -> TaskAssignment:
        """Schedule a task to the most energy-efficient data center"""
        try:
            # Get current data center statuses
            dc_statuses = await self.db.get_latest_metrics()
            
            if not dc_statuses:
                raise Exception("No data centers available")
            
            if self.model is None or self.scaler is None:
                # Fallback to simple scheduling
                return await self._simple_schedule(task, dc_statuses)
            
            # Use ML model for scheduling
            return await self._ml_schedule(task, dc_statuses)
            
        except Exception as e:
            logger.error(f"Error scheduling task: {str(e)}")
            raise
    
    async def _ml_schedule(self, task: TaskRequest, dc_statuses: List) -> TaskAssignment:
        """Use ML model to schedule task"""
        try:
            predictions = []
            
            for dc_status in dc_statuses:
                # Prepare features for prediction
                features = self._prepare_features(task, dc_status)
                features_scaled = self.scaler.transform([features])
                
                # Predict energy consumption
                predicted_energy = self.model.predict(features_scaled)[0]
                
                # Calculate predicted completion time based on current load
                base_time = task.estimated_duration
                load_factor = (dc_status.cpu_usage + dc_status.memory_usage) / 200
                predicted_time = base_time * (1 + load_factor * 0.5)
                
                predictions.append({
                    'dc_id': dc_status.dc_id,
                    'dc_name': dc_status.dc_name,
                    'predicted_energy': predicted_energy,
                    'predicted_time': predicted_time,
                    'current_load': load_factor
                })
            
            # Sort by predicted energy consumption (ascending)
            predictions.sort(key=lambda x: x['predicted_energy'])
            best_prediction = predictions[0]
            
            # Calculate confidence based on energy difference
            if len(predictions) > 1:
                energy_diff = predictions[1]['predicted_energy'] - predictions[0]['predicted_energy']
                confidence = min(0.95, 0.5 + (energy_diff / predictions[0]['predicted_energy']) * 0.5)
            else:
                confidence = 0.8
            
            # Create assignment
            assignment = TaskAssignment(
                task_id=task.task_id,
                assigned_dc_id=best_prediction['dc_id'],
                assigned_dc_name=best_prediction['dc_name'],
                confidence=confidence,
                predicted_energy=best_prediction['predicted_energy'],
                predicted_completion_time=int(best_prediction['predicted_time']),
                reasoning=f"ML model selected {best_prediction['dc_name']} with {best_prediction['predicted_energy']:.2f}W predicted consumption",
                alternative_dcs=[p['dc_id'] for p in predictions[1:3]]
            )
            
            # Store assignment in database
            await self.db.store_task_assignment(assignment)
            
            return assignment
            
        except Exception as e:
            logger.error(f"Error in ML scheduling: {str(e)}")
            # Fallback to simple scheduling
            return await self._simple_schedule(task, dc_statuses)
    
    async def _simple_schedule(self, task: TaskRequest, dc_statuses: List) -> TaskAssignment:
        """Simple fallback scheduling based on current load"""
        try:
            # Calculate load scores for each DC
            scores = []
            for dc_status in dc_statuses:
                load_score = (dc_status.cpu_usage + dc_status.memory_usage) / 200
                power_score = dc_status.power_consumption / 1000  # Normalize
                combined_score = load_score * 0.7 + power_score * 0.3
                
                scores.append({
                    'dc_id': dc_status.dc_id,
                    'dc_name': dc_status.dc_name,
                    'score': combined_score,
                    'predicted_energy': dc_status.power_consumption * (task.estimated_duration / 3600),
                    'predicted_time': task.estimated_duration * (1 + load_score * 0.3)
                })
            
            # Sort by score (ascending - lower is better)
            scores.sort(key=lambda x: x['score'])
            best_choice = scores[0]
            
            assignment = TaskAssignment(
                task_id=task.task_id,
                assigned_dc_id=best_choice['dc_id'],
                assigned_dc_name=best_choice['dc_name'],
                confidence=0.6,  # Lower confidence for simple scheduling
                predicted_energy=best_choice['predicted_energy'],
                predicted_completion_time=int(best_choice['predicted_time']),
                reasoning=f"Simple scheduling selected {best_choice['dc_name']} based on current load",
                alternative_dcs=[s['dc_id'] for s in scores[1:3]]
            )
            
            # Store assignment in database
            await self.db.store_task_assignment(assignment)
            
            return assignment
            
        except Exception as e:
            logger.error(f"Error in simple scheduling: {str(e)}")
            raise
    
    def _prepare_features(self, task: TaskRequest, dc_status) -> List[float]:
        """Prepare feature vector for ML model"""
        # Encode task priority
        priority_encoding = {'low': 0, 'medium': 1, 'high': 2, 'critical': 3}
        priority_encoded = priority_encoding.get(task.priority.value, 1)
        
        # Encode task type
        type_encoding = {'cpu_intensive': 0, 'memory_intensive': 1, 'balanced': 2, 'io_intensive': 3}
        type_encoded = type_encoding.get(task.task_type.value, 2)
        
        # Current hour (for time-based patterns)
        hour_of_day = datetime.utcnow().hour
        
        features = [
            dc_status.cpu_usage,
            dc_status.memory_usage,
            dc_status.active_tasks,
            dc_status.power_consumption,
            task.cpu_requirement,
            task.memory_requirement,
            task.estimated_duration,
            priority_encoded,
            type_encoded,
            hour_of_day
        ]
        
        return features
    
    async def _train_initial_model(self):
        """Train initial model with synthetic data"""
        try:
            # Generate synthetic training data
            training_data = self._generate_synthetic_data(1000)
            
            # Prepare features and targets
            X = training_data[self.feature_columns]
            y = training_data['energy_consumption']
            
            # Split data
            X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
            
            # Scale features
            self.scaler = StandardScaler()
            X_train_scaled = self.scaler.fit_transform(X_train)
            X_test_scaled = self.scaler.transform(X_test)
            
            # Train model
            self.model = RandomForestRegressor(
                n_estimators=100,
                max_depth=10,
                random_state=42,
                n_jobs=-1
            )
            self.model.fit(X_train_scaled, y_train)
            
            # Evaluate model
            y_pred = self.model.predict(X_test_scaled)
            mse = mean_squared_error(y_test, y_pred)
            r2 = r2_score(y_test, y_pred)
            
            logger.info(f"Initial model trained - MSE: {mse:.2f}, R²: {r2:.3f}")
            
            # Save model
            await self._save_model()
            
            # Update model info
            self.model_info = MLModelInfo(
                model_type="RandomForestRegressor",
                version="1.0.0",
                training_date=datetime.utcnow(),
                accuracy=r2,
                features_used=self.feature_columns,
                training_samples=len(X_train),
                performance_metrics={"mse": mse, "r2": r2}
            )
            
        except Exception as e:
            logger.error(f"Error training initial model: {str(e)}")
            raise
    
    def _generate_synthetic_data(self, n_samples: int) -> pd.DataFrame:
        """Generate synthetic training data"""
        np.random.seed(42)
        
        data = []
        for _ in range(n_samples):
            # Random DC state
            cpu_usage = np.random.uniform(10, 90)
            memory_usage = np.random.uniform(20, 85)
            active_tasks = np.random.randint(0, 20)
            base_power = np.random.uniform(200, 800)
            
            # Random task
            task_cpu = np.random.uniform(5, 50)
            task_memory = np.random.uniform(1, 8)
            task_duration = np.random.randint(60, 3600)
            task_priority = np.random.randint(0, 4)
            task_type = np.random.randint(0, 4)
            hour = np.random.randint(0, 24)
            
            # Calculate synthetic energy consumption
            load_factor = (cpu_usage + memory_usage) / 200
            task_factor = (task_cpu + task_memory * 10) / 100
            time_factor = task_duration / 3600
            
            energy_consumption = base_power * (1 + load_factor * 0.5 + task_factor * 0.3) * time_factor
            
            data.append({
                'cpu_usage': cpu_usage,
                'memory_usage': memory_usage,
                'active_tasks': active_tasks,
                'power_consumption': base_power,
                'task_cpu_requirement': task_cpu,
                'task_memory_requirement': task_memory,
                'task_duration': task_duration,
                'task_priority_encoded': task_priority,
                'task_type_encoded': task_type,
                'hour_of_day': hour,
                'energy_consumption': energy_consumption
            })
        
        return pd.DataFrame(data)
    
    async def _save_model(self):
        """Save trained model and scaler"""
        try:
            os.makedirs(os.path.dirname(self.model_path), exist_ok=True)
            joblib.dump(self.model, self.model_path)
            joblib.dump(self.scaler, self.scaler_path)
            logger.info("Model and scaler saved successfully")
        except Exception as e:
            logger.error(f"Error saving model: {str(e)}")
    
    async def _load_model(self):
        """Load trained model and scaler"""
        try:
            self.model = joblib.load(self.model_path)
            self.scaler = joblib.load(self.scaler_path)
            logger.info("Model and scaler loaded successfully")
        except Exception as e:
            logger.error(f"Error loading model: {str(e)}")
            raise
    
    async def retrain_model(self):
        """Retrain model with recent data"""
        try:
            logger.info("Starting model retraining...")
            
            # Get recent data from database
            since = datetime.utcnow() - timedelta(days=7)
            # This would fetch real data in production
            # For now, generate new synthetic data
            training_data = self._generate_synthetic_data(500)
            
            # Retrain model (similar to initial training)
            X = training_data[self.feature_columns]
            y = training_data['energy_consumption']
            
            X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
            
            X_train_scaled = self.scaler.transform(X_train)
            X_test_scaled = self.scaler.transform(X_test)
            
            self.model.fit(X_train_scaled, y_train)
            
            y_pred = self.model.predict(X_test_scaled)
            r2 = r2_score(y_test, y_pred)
            
            await self._save_model()
            
            logger.info(f"Model retrained successfully - R²: {r2:.3f}")
            
        except Exception as e:
            logger.error(f"Error retraining model: {str(e)}")
    
    async def get_model_info(self) -> Dict[str, Any]:
        """Get information about the current model"""
        if self.model_info:
            return self.model_info.model_dump()
        else:
            return {
                "model_type": "RandomForestRegressor",
                "version": "1.0.0",
                "status": "loaded" if self.model else "not_loaded"
            }
