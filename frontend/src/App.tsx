import { Outlet } from "react-router";
import { UserProvider } from "./contexts/context";

export default function App() {
    return (
        <UserProvider>
            <Outlet/>
        </UserProvider>
    )
}