import React, { useEffect, useRef, useState } from "react";
import * as faceapi from "face-api.js";
import { useUserContext } from "@/contexts/context";

export default function Verify() {
    const { user } = useUserContext();
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const [status, setStatus] = useState("Loading models...");
    const [matchResult, setMatchResult] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const referenceDescriptor = useRef(null);
    const verificationInterval = useRef(null);

    // Load models and prepare reference descriptor
    useEffect(() => {
        const loadModels = async () => {
            try {
                setIsLoading(true);
                setError(null);
                
                const MODEL_URL = "/models";
                
                setStatus("Loading detection model...");
                console.log("Loading models from:", MODEL_URL);

                // Load models one by one with individual error handling
                try {
                    await faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL);
                    setStatus("Detection model loaded. Loading landmarks model...");
                } catch (err) {
                    console.error("SSD MobileNet model loading failed:", err);
                    throw new Error(`Failed to load detection model: ${err.message}`);
                }

                try {
                    await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
                    setStatus("Landmarks model loaded. Loading recognition model...");
                } catch (err) {
                    console.error("Face landmarks model loading failed:", err);
                    throw new Error(`Failed to load landmarks model: ${err.message}`);
                }

                try {
                    await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL);
                    setStatus("All models loaded successfully!");
                } catch (err) {
                    console.error("Face recognition model loading failed:", err);
                    throw new Error(`Failed to load recognition model: ${err.message}`);
                }

                // Verify models are actually loaded
                if (!faceapi.nets.ssdMobilenetv1.isLoaded) {
                    throw new Error("Detection model failed to initialize");
                }
                if (!faceapi.nets.faceLandmark68Net.isLoaded) {
                    throw new Error("Landmarks model failed to initialize");
                }
                if (!faceapi.nets.faceRecognitionNet.isLoaded) {
                    throw new Error("Recognition model failed to initialize");
                }
                
                setStatus("Models loaded. Preparing reference face...");

                if (!user?.photo) {
                    throw new Error("No reference photo available.");
                }

                // Create reference image
                const img = new Image();
                img.crossOrigin = "anonymous";
                
                // Handle both base64 and regular image URLs
                if (user.photo.startsWith('data:')) {
                    img.src = user.photo;
                } else {
                    img.src = `data:image/jpeg;base64,${user.photo}`;
                }

                // Wait for image to load
                await new Promise((resolve, reject) => {
                    img.onload = resolve;
                    img.onerror = (e) => {
                        console.error("Image loading error:", e);
                        reject(new Error("Failed to load reference image - check image format"));
                    };
                    setTimeout(() => reject(new Error("Image load timeout after 10 seconds")), 10000);
                });

                setStatus("Analyzing reference face...");
                console.log("Image loaded successfully, detecting face...");

                // Get face descriptor from reference image
                const refDesc = await faceapi
                    .detectSingleFace(img, new faceapi.SsdMobilenetv1Options())
                    .withFaceLandmarks()
                    .withFaceDescriptor();

                if (!refDesc || !refDesc.descriptor) {
                    throw new Error("Could not detect face in reference photo. Please ensure the photo clearly shows a face.");
                }

                console.log("Face descriptor extracted successfully");
                referenceDescriptor.current = refDesc.descriptor;
                setStatus("Reference face ready. Starting camera...");
                
                await startCamera();
                setIsLoading(false);
                
            } catch (err) {
                console.error("Model loading error:", err);
                setError(err.message);
                setStatus(`Error: ${err.message}`);
                setIsLoading(false);
            }
        };

        loadModels();
        
        // Cleanup function
        return () => {
            if (verificationInterval.current) {
                clearInterval(verificationInterval.current);
            }
            stopCamera();
        };
    }, [user?.photo]);

    // Start webcam
    const startCamera = async () => {
        try {
            if (!videoRef.current) {
                throw new Error("Video element not available");
            }

            // Request camera permission and stream
            const stream = await navigator.mediaDevices.getUserMedia({ 
                video: { 
                    width: { ideal: 640 },
                    height: { ideal: 480 },
                    facingMode: "user"
                } 
            });
            
            videoRef.current.srcObject = stream;
            
            // Wait for video to be ready
            await new Promise((resolve) => {
                videoRef.current.onloadedmetadata = () => {
                    videoRef.current.play();
                    resolve();
                };
            });

            setStatus("Camera started. Looking for a match...");
            startVerificationLoop();
            
        } catch (err) {
            console.error("Camera error:", err);
            let errorMessage = "Camera access failed. ";
            
            if (err.name === 'NotAllowedError') {
                errorMessage += "Please allow camera access and refresh the page.";
            } else if (err.name === 'NotFoundError') {
                errorMessage += "No camera found on this device.";
            } else {
                errorMessage += err.message;
            }
            
            setError(errorMessage);
            setStatus(`Error: ${errorMessage}`);
        }
    };

    // Stop camera
    const stopCamera = () => {
        if (videoRef.current?.srcObject) {
            const stream = videoRef.current.srcObject;
            const tracks = stream.getTracks();
            tracks.forEach(track => track.stop());
            videoRef.current.srcObject = null;
        }
    };

    // Loop to verify in real-time
    const startVerificationLoop = () => {
        if (verificationInterval.current) {
            clearInterval(verificationInterval.current);
        }

        verificationInterval.current = setInterval(async () => {
            try {
                if (!videoRef.current || !referenceDescriptor.current || videoRef.current.readyState !== 4) {
                    return;
                }

                // Detect face in current video frame
                const detection = await faceapi
                    .detectSingleFace(videoRef.current, new faceapi.SsdMobilenetv1Options())
                    .withFaceLandmarks()
                    .withFaceDescriptor();

                if (detection && detection.descriptor) {
                    // Calculate similarity
                    const distance = faceapi.euclideanDistance(
                        referenceDescriptor.current,
                        detection.descriptor
                    );
                    
                    // Threshold for matching (lower = more similar)
                    const threshold = 0.6;
                    const similarity = Math.max(0, (1 - distance) * 100);
                    
                    if (distance < threshold) {
                        setMatchResult(`✅ Match detected (${similarity.toFixed(1)}% similarity)`);
                    } else {
                        setMatchResult(`❌ Not a match (${similarity.toFixed(1)}% similarity)`);
                    }
                } else {
                    setMatchResult("🔍 No face detected");
                }
            } catch (err) {
                console.error("Verification error:", err);
                setMatchResult("⚠️ Verification error");
            }
        }, 1000);
    };

    const retrySetup = () => {
        setError(null);
        setMatchResult(null);
        window.location.reload(); // Simple retry by reloading
    };

    return (
        <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-lg">
            <h2 className="text-2xl font-bold mb-4 text-center">Live Face Verification</h2>
            
            <div className="mb-4">
                <div className={`p-3 rounded-lg ${error ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                    <p className="font-medium">{status}</p>
                </div>
            </div>

            {error && (
                <div className="mb-4">
                    <button 
                        onClick={retrySetup}
                        className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors"
                    >
                        Try Again
                    </button>
                </div>
            )}

            <div className="relative mb-4">
                <video 
                    ref={videoRef} 
                    width={640} 
                    height={480} 
                    className="w-full max-w-md mx-auto border-2 border-gray-300 rounded-lg"
                    style={{ display: isLoading ? 'none' : 'block' }}
                />
                
                {isLoading && (
                    <div className="w-full max-w-md mx-auto h-60 bg-gray-200 rounded-lg flex items-center justify-center">
                        <div className="text-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2"></div>
                            <p className="text-gray-600">Loading...</p>
                        </div>
                    </div>
                )}
                
                <canvas 
                    ref={canvasRef} 
                    style={{ display: 'none' }}
                />
            </div>

            {matchResult && !error && (
                <div className="text-center">
                    <div className={`inline-block px-4 py-2 rounded-lg font-bold text-lg ${
                        matchResult.includes('✅') 
                            ? 'bg-green-100 text-green-700' 
                            : matchResult.includes('❌')
                            ? 'bg-red-100 text-red-700'
                            : 'bg-yellow-100 text-yellow-700'
                    }`}>
                        {matchResult}
                    </div>
                </div>
            )}

            <div className="mt-6 text-sm text-gray-600">
                <h3 className="font-semibold mb-2">Troubleshooting Model Loading:</h3>
                <ul className="list-disc list-inside space-y-1">
                    <li>Check browser console for specific errors</li>
                    <li>Verify model files are in <code>/public/models/</code> directory</li>
                    <li>Required files:</li>
                    <ul className="list-disc list-inside ml-4 mt-1">
                        <li><code>ssd_mobilenetv1_model-weights_manifest.json</code></li>
                        <li><code>ssd_mobilenetv1_model-shard1.bin</code></li>
                        <li><code>face_landmark_68_model-weights_manifest.json</code></li>
                        <li><code>face_landmark_68_model-shard1.bin</code></li>
                        <li><code>face_recognition_model-weights_manifest.json</code></li>
                        <li><code>face_recognition_model-shard1.bin</code></li>
                        <li><code>face_recognition_model-shard2.bin</code></li>
                    </ul>
                    <li>Ensure files are accessible (try visiting <code>yoursite.com/models/ssd_mobilenetv1_model-weights_manifest.json</code>)</li>
                    <li>Check network tab in dev tools for 404 errors</li>
                    <li>Ensure page is served over HTTPS for camera access</li>
                </ul>
                
                <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                    <p className="font-semibold text-blue-800">Download Models:</p>
                    <p className="text-blue-700">Get model files from: <br/>
                    <a 
                        href="https://github.com/justadudewhohacks/face-api.js/tree/master/weights" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="underline hover:text-blue-900"
                    >
                        https://github.com/justadudewhohacks/face-api.js/tree/master/weights
                    </a></p>
                </div>
            </div>
        </div>
    );
}