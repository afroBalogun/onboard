import { useContext, useState, createContext, ReactNode } from "react";

type User = {
    birthdate: string;
    bvn: string;
    fieldMatches: {
        lastName: boolean;
    };
    firstName: string;
    gender: string;
    lastName: string;
    middleName: string;
    phone: string;
    photo: string;
};

type UserContextType = {
    user: User;
    setUser: (user: User) => void;
};

const UserContext = createContext<UserContextType | undefined>(undefined);

export const useUserContext = () => {
    const context = useContext(UserContext);
    if (!context) {
        throw new Error("useUserContext must be used within a UserProvider");
    }
    return context;
};

type UserProviderProps = {
    children: ReactNode;
};

export const UserProvider = ({ children }: UserProviderProps) => {
    const [user, setUser] = useState<User>({
        birthdate: '',
        bvn: '',
        fieldMatches: {
            lastName: false
        },
        firstName: '',
        gender: '',
        lastName: '',
        middleName: '',
        phone: '',
        photo: ''
    });

    return(
        <UserContext.Provider value={{ user, setUser }}>
            {children}
        </UserContext.Provider>
    )


};
