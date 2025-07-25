import { NextResponse } from 'next/server';

export async function GET() {
  try {
    // Test direct connection to backend
    const backendUrl = 'http://54.162.187.46:8000/health';
    
    console.log('Testing direct connection to:', backendUrl);
    
    const response = await fetch(backendUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data = await response.text();
    
    return NextResponse.json({
      success: true,
      status: response.status,
      data: data,
      message: 'Backend connection successful'
    });
  } catch (error) {
    console.error('Backend connection test failed:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      message: 'Backend connection failed'
    }, { status: 500 });
  }
}
