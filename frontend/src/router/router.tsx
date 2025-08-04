import { createBrowserRouter } from "react-router";
import App from "../App";
import Home from "../pages/Home";
import Register from "../pages/Register";
import Verify from "../pages/Verify";

const router = createBrowserRouter([
    {
        path: "/",
        element: <App/>,
        children: [
            {
                path: "/",
                element: <Home/>
            },
            {
                path: "/register",
                element: <Register/>
            },
            {
                path: "/verify",
                element: <Verify/>
            }
        ]
    }
]);

export default router;