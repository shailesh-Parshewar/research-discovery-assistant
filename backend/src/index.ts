import e from "express"
import dotenv from "dotenv"
import cookieParser from "cookie-parser"
import authRouter from "./routes/auth"
import workspaceRouter from "./routes/workspace"

// this will help get envs using process.env
dotenv.config()

const app = e()
app.use(e.json())
app.use(cookieParser())
const port = process.env.port || 5000

app.use("/auth", authRouter)
app.use("/workspace", workspaceRouter)

app.listen(port, () => {
    console.log("server listening on port ", port)
})