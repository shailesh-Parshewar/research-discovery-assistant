import { redirect } from "next/navigation"



const page = async () => {
    redirect("/dashboard")
    return <>hello</>
}


export default page