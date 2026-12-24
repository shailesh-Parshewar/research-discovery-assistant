import dotenv from "dotenv";
import app from "./app";

// this will help get envs using process.env
dotenv.config();

const port = process.env.PORT || process.env.port || 5000;

app.listen(port, () => {
  console.log("server listening on port ", port);
});
