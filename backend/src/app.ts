import cookieParser from "cookie-parser";
import e from "express";
import authRouter from "./routes/auth";
import bookmarkRouter from "./routes/bookmark";
import notificationRouter from "./routes/notification";
import paperRouter from "./routes/paper";
import searchRouter from "./routes/search";
import workspaceRouter from "./routes/workspace";

export const app = e();

app.use(e.json());
app.use(cookieParser());

app.use("/auth", authRouter);
app.use("/bookmarks", bookmarkRouter);
app.use("/workspace", workspaceRouter);
app.use("/workspaces", workspaceRouter);
app.use("/notifications", notificationRouter);
app.use("/papers", paperRouter);
app.use("/search", searchRouter);

export default app;
