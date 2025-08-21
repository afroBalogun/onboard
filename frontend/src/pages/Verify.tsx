import React, { useEffect, useRef, useState } from "react";
import { useUserContext } from "@/contexts/context";
import Webcam from "react-webcam"; // Import the Webcam component
import { useNavigate } from "react-router";

export default function Verify() {
    const { user } = useUserContext();
    const webcamRef = useRef(null); // Use a ref for the Webcam component
    const [status, setStatus] = useState("Initializing camera...");
    const [matchResult, setMatchResult] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [capturedImage, setCapturedImage] = useState(null);

    const navigate = useNavigate();

    // CompreFace configuration
    const COMPREFACE_BASE_URL = 'http://localhost:8000';
    const API_KEY = import.meta.env.VITE_COMPREFACE_API_KEY;

    useEffect(() => {
        if (!user?.photo) {
            setError("No reference photo available.");
            setIsLoading(false);
        }
    }, [user?.photo]);

    // This function will be called by Webcam when the stream is ready
    const handleUserMedia = () => {
        setIsLoading(false);
        setStatus("Camera ready. Click 'Capture & Verify' to compare faces.");
    };

    // This function will be called by Webcam if there's an error
    const handleUserMediaError = (err) => {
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
        setIsLoading(false);
    };

    // Capture image from webcam
    const captureImage = () => {
        if (!webcamRef.current) return null;

        const capturedData = webcamRef.current.getScreenshot();
        setCapturedImage(capturedData);
        return capturedData;
    };

    // Convert base64 to blob for API submission
    const base64ToBlob = (base64Data) => {
        const byteCharacters = atob(base64Data.split(',')[1]);
        const byteNumbers = new Array(byteCharacters.length);

        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }

        const byteArray = new Uint8Array(byteNumbers);
        return new Blob([byteArray], { type: 'image/jpeg' });
    };

    // Verify faces using CompreFace API
    const verifyFaces = async () => {
        try {
            setStatus("Capturing image...");
            const webcamImage = captureImage();

            if (!webcamImage) {
                throw new Error("Failed to capture webcam image");
            }

            setStatus("Verifying faces...");

            // Prepare FormData
            const formData = new FormData();

            // Add reference image (user.photo)
            const referenceImageData = user.photo.startsWith('data:')
                ? user.photo
                : `data:image/jpeg;base64,${user.photo}`;
            const referenceBlob = base64ToBlob(referenceImageData);
            formData.append('source_image', referenceBlob, 'reference.jpg');

            // Add webcam image
            const webcamBlob = base64ToBlob(webcamImage);
            formData.append('target_image', webcamBlob, 'webcam.jpg');

            // Make API call to CompreFace
            const response = await fetch(`${COMPREFACE_BASE_URL}/api/v1/verification/verify`, {
                method: 'POST',
                headers: {
                    'x-api-key': API_KEY
                },
                body: formData
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(`API Error: ${response.status} - ${errorData.message || 'Unknown error'}`);
            }

            const result = await response.json();
            console.log('CompreFace result:', result);

            // Process result
            if (result.result && result.result.length > 0) {
                const verification = result.result[0];
                const similarity = (verification.face_matches[0].similarity * 100).toFixed(1);
                const isMatch = verification.face_matches[0].similarity > 0.8; // Adjust threshold as needed

                if (isMatch) {
                    setMatchResult(`✅ Match confirmed! (${similarity}% similarity)`);
                } else {
                    setMatchResult(`❌ No match detected (${similarity}% similarity)`);
                }
            } else {
                setMatchResult("⚠️ Could not detect faces in one or both images");
            }

            setStatus("Verification complete. Click 'Capture & Verify' to try again.");

        } catch (err) {
            console.error("Verification error:", err);
            setError(err.message);
            setStatus("Verification failed. Please try again.");
            setMatchResult("⚠️ Verification error occurred");
        }
    };

    const retrySetup = () => {
        setError(null);
        setMatchResult(null);
        setCapturedImage(null);
        setIsLoading(true);
        setStatus("Initializing camera...");
        // Re-mount the component to trigger a new webcam stream
    };

    // Prepare reference image for display
    const referenceImageSrc = user?.photo
        ? (user.photo.startsWith('data:') ? user.photo : `data:image/jpeg;base64,${user.photo}`)
        : null;

    return (
        <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-lg">
            <h2 className="text-2xl font-bold mb-4 text-center">Face Verification</h2>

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

            {/* Image comparison section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                {/* Reference Image */}
                <div className="text-center">
                    <h3 className="text-lg font-semibold mb-2">Reference Photo</h3>
                    <div className="border-2 border-gray-300 rounded-lg p-4 bg-gray-50">
                        {referenceImageSrc ? (
                            <img
                                src={referenceImageSrc}
                                alt="Reference"
                                className="max-w-full h-64 object-cover mx-auto rounded"
                            />
                        ) : (
                            <div className="h-64 flex items-center justify-center text-gray-500">
                                No reference image available
                            </div>
                        )}
                    </div>
                </div>

                {/* Live Camera / Captured Image */}
                <div className="text-center">
                    <h3 className="text-lg font-semibold mb-2">Live Camera</h3>
                    <div className="border-2 border-gray-300 rounded-lg p-4 bg-gray-50 relative">
                        {/* Use Webcam component instead of video tag */}
                        {user?.photo && (
                            <Webcam
                                audio={false}
                                ref={webcamRef}
                                className="w-full h-64 object-cover rounded"
                                mirrored={true}
                                screenshotFormat="image/jpeg"
                                videoConstraints={{
                                    width: 640,
                                    height: 480,
                                    facingMode: "user"
                                }}
                                onUserMedia={handleUserMedia}
                                onUserMediaError={handleUserMediaError}
                            />
                        )}

                        {isLoading && (
                            <div className="absolute inset-0 bg-gray-100 flex items-center justify-center rounded">
                                <div className="text-center">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2"></div>
                                    <p className="text-gray-600">Loading camera...</p>
                                </div>
                            </div>
                        )}
                        
                        {capturedImage && (
                            <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center rounded">
                                <img
                                    src={capturedImage}
                                    alt="Captured"
                                    className="max-w-full max-h-full object-cover rounded"
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Action buttons */}
            {!isLoading && !error && (
                <div className="text-center mb-4">
                    <button
                        onClick={verifyFaces}
                        className="bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-lg font-semibold transition-colors mr-4"
                    >
                        📸 Capture & Verify
                    </button>

                    {capturedImage && (
                        <button
                            onClick={() => setCapturedImage(null)}
                            className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-3 rounded-lg transition-colors"
                        >
                            Clear Capture
                        </button>
                    )}
                </div>
            )}

            {/* Results */}
            {matchResult && !error && (
                <div className="text-center">
                    <div className={`inline-block px-6 py-3 rounded-lg font-bold text-lg ${matchResult.includes('✅')
                        ? 'bg-green-100 text-green-700 border border-green-300'
                        : matchResult.includes('❌')
                            ? 'bg-red-100 text-red-700 border border-red-300'
                            : 'bg-yellow-100 text-yellow-700 border border-yellow-300'
                    }`}>
                        {matchResult}
                    </div>
                </div>
            )}

            {/* API Configuration Note */}
            <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800">
                    <strong>Note:</strong> Make sure to replace <code>API_KEY</code> with your actual CompreFace API key from the admin panel.
                </p>
            </div>
        </div>
    );
}