import { DateFilter, getTodoHistory, StatusFilter } from "@/lib/todo-store";
import { requireUser, unauthorizedResponse } from "@/lib/auth";

const statusFilters: StatusFilter[] = ["all", "completed", "unfinished"];
const dateFilters: DateFilter[] = ["all", "today", "last7days", "last30days"];

export async function GET(request: Request) {
  const user = await requireUser();

  if (!user) {
    return unauthorizedResponse();
  }

  const url = new URL(request.url);
  const query = url.searchParams.get("query") ?? "";
  const statusFromUrl = url.searchParams.get("status") ?? "all";
  const dateFromUrl = url.searchParams.get("date") ?? "all";

  const status: StatusFilter = statusFilters.includes(statusFromUrl as StatusFilter)
    ? (statusFromUrl as StatusFilter)
    : "all";

  const date: DateFilter = dateFilters.includes(dateFromUrl as DateFilter)
    ? (dateFromUrl as DateFilter)
    : "all";

  const history = await getTodoHistory(user.id, query, status, date);

  return Response.json(history);
}
