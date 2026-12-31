import { getCurrentUser } from "@/utils/auth.actions";
import { redirect } from "next/navigation";
import { SearchHistoryView } from "./search-history-view";

export const instant = false;

const page = async () => {
  if (!(await getCurrentUser())) redirect("/sign-in");
  return <SearchHistoryView />;
};

export default page;
