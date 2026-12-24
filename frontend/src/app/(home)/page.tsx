import { redirect } from "next/navigation";

export const instant = false;

const page = async () => {
  redirect("/dashboard");
  return <>hello</>;
};

export default page;