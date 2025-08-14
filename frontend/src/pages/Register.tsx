import { useUserContext } from "@/contexts/context";
import axios from "axios";
import React, { useState } from "react";
import { useNavigate } from "react-router";

export default function Register() {
    const [idType, setIdType] = useState("bvn");
    const [idValue, setIdValue] = useState("");
    const { user, setUser } = useUserContext();
    const navigate = useNavigate()

    type FormData = {
        documentType: string;
        documentValue?: string;
    };
    const [formData, setFormData] = useState<FormData>({
        documentType: "",
        documentValue: "",
    });

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        try {
            const response = await axios.get(
                `${import.meta.env.VITE_API_URL + formData.documentValue}`,
            );
            setUser(response.data);
            navigate("/verify")
            // console.log("Success:", response.data);
        } catch (error) {
            console.error("Error registering:", error);
        }
    }

    console.log(user);
    // console.log(formData.documentValue)

    return (
        <main className='bg-[#0f427c] h-screen flex flex-col items-center justify-center'>
            <form
                onSubmit={handleSubmit}
                className='flex flex-col items-center justify-center space-y-4 w-98 px-10 bg-white p-6 rounded-lg shadow-md'
            >
                <div className='flex flex-col gap-2 w-full'>
                    <label className='mb-1'>
                        <span className='text-[#414656] font-semibold mr-2'>Register with:</span>
                    </label>
                    <div className='flex gap-4 mb-2'>
                        <label className='flex items-center'>
                            <input
                                type='radio'
                                name='id-type'
                                value='bvn'
                                checked={idType === "bvn"}
                                onChange={() => {
                                    setIdType("bvn");
                                    setFormData({
                                        ...formData,
                                        documentType: "bvn",
                                        documentValue: "",
                                    });
                                    setIdValue("");
                                }}
                                className='mr-1'
                            />
                            BVN
                        </label>
                        <label className='flex items-center'>
                            <input
                                type='radio'
                                name='id-type'
                                value='passport'
                                checked={idType === "passport"}
                                onChange={() => {
                                    setIdType("passport");
                                    setFormData({
                                        ...formData,
                                        documentType: "passport",
                                        documentValue: "",
                                    });
                                    setIdValue("");
                                }}
                                className='mr-1'
                            />
                            Passport
                        </label>
                    </div>
                    <label htmlFor='id-value' className='text-[#414656] font-semibold'>
                        {idType === "bvn" ? "BVN:" : "Passport:"}
                    </label>
                    <input
                        type='text'
                        id='id-value'
                        name='id-value'
                        className='bg-gray-100 py-2 px-3 focus:outline-blue-500 w-full'
                        required
                        value={formData.documentValue}
                        onChange={(e) => {
                            setIdValue(e.target.value);
                            setFormData({
                                ...formData,
                                documentType: idType,
                                documentValue: e.target.value,
                            });
                        }}
                        placeholder={
                            idType === "bvn"
                                ? "Enter your BVN"
                                : "Enter your Passport Number"
                        }
                    />
                </div>
                <button
                    type='submit'
                    className='bg-blue-500 text-white py-2 px-4 rounded hover:bg-blue-600 hover:cursor-pointer'
                >
                    Register
                </button>
            </form>
        </main>
    );
}
