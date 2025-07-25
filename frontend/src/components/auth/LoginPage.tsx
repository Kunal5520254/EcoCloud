'use client';

import { useState } from 'react';
import { Zap, Eye, EyeOff, Lock, User, Leaf } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Store email for user info
    localStorage.setItem('demo_email', email);

    // Simulate login process
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Store auth token (in real app, this would come from API)
    localStorage.setItem('smartgreen_auth', 'authenticated');

    // Extract user info from email
    const role = email.includes('admin') ? 'Admin' :
                 email.includes('operator') ? 'Operator' : 'Viewer';

    const userData = { email, role };
    localStorage.setItem('smartgreen_user', JSON.stringify(userData));

    setIsLoading(false);

    // Force page reload to trigger auth state change
    window.location.href = '/dashboard';
  };

  const demoCredentials = [
    { role: 'Admin', email: 'admin@smartgreen.com', password: 'admin123' },
    { role: 'Operator', email: 'operator@smartgreen.com', password: 'operator123' },
    { role: 'Viewer', email: 'viewer@smartgreen.com', password: 'viewer123' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Enhanced Background Elements */}
      <div className="absolute inset-0 opacity-40">
        <div className="absolute inset-0" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23e2e8f0' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='1'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          backgroundSize: '60px 60px'
        }}></div>
      </div>

      {/* Floating Elements */}
      <div className="absolute top-20 left-20 w-32 h-32 bg-gradient-to-r from-green-400/20 to-blue-500/20 rounded-full blur-xl animate-pulse"></div>
      <div className="absolute bottom-20 right-20 w-40 h-40 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-full blur-xl animate-pulse delay-1000"></div>
      <div className="absolute top-1/2 left-10 w-24 h-24 bg-gradient-to-r from-purple-400/20 to-pink-500/20 rounded-full blur-xl animate-pulse delay-500"></div>

      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-2 gap-12 items-center relative z-10">
        {/* Left Side - Enhanced Branding */}
        <div className="text-center lg:text-left space-y-10">
          {/* Logo and Company Name */}
          <div className="space-y-6">
            <div className="flex items-center justify-center lg:justify-start space-x-4">
              <div className="relative group">
                <div className="w-20 h-20 bg-gradient-to-br from-emerald-400 via-blue-500 to-purple-600 rounded-3xl flex items-center justify-center shadow-2xl transform group-hover:scale-105 transition-all duration-300">
                  <Zap className="w-10 h-10 text-white" />
                </div>
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-gradient-to-r from-green-400 to-emerald-500 rounded-full flex items-center justify-center shadow-lg">
                  <Leaf className="w-4 h-4 text-white" />
                </div>
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-400/20 via-blue-500/20 to-purple-600/20 rounded-3xl blur-xl -z-10 group-hover:blur-2xl transition-all duration-300"></div>
              </div>
              <div className="space-y-1">
                <h1 className="text-5xl font-black bg-gradient-to-r from-emerald-600 via-blue-600 to-purple-600 bg-clip-text text-transparent tracking-tight">
                  EcoCloud
                </h1>
                <p className="text-slate-600 dark:text-slate-400 text-sm font-medium tracking-wide uppercase">
                  Enterprise Cloud Platform
                </p>
              </div>
            </div>

            {/* Main Headline */}
            <div className="space-y-4">
              <h2 className="text-4xl lg:text-5xl font-bold text-slate-900 dark:text-white leading-tight">
                Next-Generation
                <span className="block bg-gradient-to-r from-emerald-600 via-blue-600 to-purple-600 bg-clip-text text-transparent">
                  Cloud Infrastructure
                </span>
              </h2>

              <p className="text-xl text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                Enterprise-grade cloud infrastructure with intelligent resource management,
                real-time monitoring, and AI-powered optimization that delivers
                <span className="text-emerald-600 font-semibold"> 40% energy savings</span> and
                <span className="text-blue-600 font-semibold"> 99.9% uptime</span>.
              </p>
            </div>
          </div>

          {/* Enhanced Features Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="group bg-white/80 dark:bg-slate-800/80 backdrop-blur-lg rounded-2xl p-6 border border-slate-200/50 dark:border-slate-700/50 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
              <div className="w-12 h-12 bg-gradient-to-br from-emerald-100 to-emerald-200 dark:from-emerald-900 dark:to-emerald-800 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                <Zap className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white mb-2 text-lg">Real-time Analytics</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">Live performance metrics with millisecond precision monitoring</p>
            </div>

            <div className="group bg-white/80 dark:bg-slate-800/80 backdrop-blur-lg rounded-2xl p-6 border border-slate-200/50 dark:border-slate-700/50 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                <Lock className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white mb-2 text-lg">AI Optimization</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">Machine learning algorithms for intelligent workload distribution</p>
            </div>

            <div className="group bg-white/80 dark:bg-slate-800/80 backdrop-blur-lg rounded-2xl p-6 border border-slate-200/50 dark:border-slate-700/50 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-100 to-purple-200 dark:from-purple-900 dark:to-purple-800 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                <Leaf className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white mb-2 text-lg">Carbon Neutral</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">Sustainable computing with zero-emission data centers</p>
            </div>
          </div>
        </div>

        {/* Right Side - Enhanced Login Form */}
        <div className="w-full max-w-lg mx-auto">
          <div className="bg-white/95 dark:bg-slate-800/95 backdrop-blur-2xl rounded-3xl shadow-2xl border border-slate-200/50 dark:border-slate-700/50 p-10 relative overflow-hidden">
            {/* Form Background Gradient */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/50 via-transparent to-slate-50/50 dark:from-slate-800/50 dark:via-transparent dark:to-slate-900/50"></div>

            <div className="relative z-10">
              {/* Header */}
              <div className="text-center mb-10">
                <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                  <Lock className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-3xl font-bold text-slate-900 dark:text-white mb-3">
                  Welcome Back
                </h3>
                <p className="text-slate-600 dark:text-slate-400 text-lg">
                  Access your enterprise dashboard
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-8">
                {/* Email Field */}
                <div className="space-y-3">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wide">
                    Email Address
                  </label>
                  <div className="relative group">
                    <User className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-emerald-500 transition-colors duration-200" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-12 pr-4 py-4 border-2 border-slate-200 dark:border-slate-600 rounded-2xl bg-white/50 dark:bg-slate-700/50 text-slate-900 dark:text-white placeholder-slate-500 focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all duration-300 text-lg"
                      placeholder="admin@ecocloud.com"
                      required
                    />
                  </div>
                </div>

                {/* Password Field */}
                <div className="space-y-3">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wide">
                    Password
                  </label>
                  <div className="relative group">
                    <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-emerald-500 transition-colors duration-200" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-12 pr-14 py-4 border-2 border-slate-200 dark:border-slate-600 rounded-2xl bg-white/50 dark:bg-slate-700/50 text-slate-900 dark:text-white placeholder-slate-500 focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all duration-300 text-lg"
                      placeholder="••••••••••"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-emerald-500 transition-colors duration-200 p-1"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {/* Enhanced Login Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-gradient-to-r from-emerald-500 via-blue-500 to-purple-600 hover:from-emerald-600 hover:via-blue-600 hover:to-purple-700 text-white font-bold py-4 px-6 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] hover:shadow-2xl disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-xl relative overflow-hidden group"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  {isLoading ? (
                    <div className="flex items-center justify-center space-x-3 relative z-10">
                      <div className="w-6 h-6 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span className="text-lg">Authenticating...</span>
                    </div>
                  ) : (
                    <span className="text-lg font-semibold relative z-10">Access Dashboard</span>
                  )}
                </button>
              </form>

              {/* Enhanced Demo Credentials */}
              <div className="mt-10 pt-8 border-t border-slate-200/50 dark:border-slate-700/50">
                <div className="text-center mb-6">
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                    Demo Access
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-500 mt-1">
                    Click any role to auto-fill credentials
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {demoCredentials.map((cred, index) => (
                    <button
                      key={index}
                      onClick={() => {
                        setEmail(cred.email);
                        setPassword(cred.password);
                      }}
                      className="group w-full text-left p-4 bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-700 dark:to-slate-800 rounded-xl hover:from-emerald-50 hover:to-blue-50 dark:hover:from-slate-600 dark:hover:to-slate-700 transition-all duration-300 border border-slate-200/50 dark:border-slate-600/50 hover:border-emerald-200 dark:hover:border-slate-500 hover:shadow-lg"
                    >
                      <div className="flex justify-between items-center">
                        <div className="flex items-center space-x-3">
                          <div className={`w-3 h-3 rounded-full ${
                            index === 0 ? 'bg-emerald-500' :
                            index === 1 ? 'bg-blue-500' : 'bg-purple-500'
                          }`}></div>
                          <span className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                            {cred.role} Access
                          </span>
                        </div>
                        <span className="text-xs text-slate-500 dark:text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors font-medium">
                          Click to use →
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-400 mt-2 font-mono">
                        {cred.email}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
