import { Link } from "react-router";

export default function Home() {
    return (
        <main className="h-screen flex flex-col items-center justify-center">
            <h2 className="text-2xl mb-4">
                Welcome to the ISSL Onboarding Application!
            </h2>
            <Link to="/register" className="text-blue-500 hover:underline">
                Click here to register
            </Link>
        </main>
    );
}