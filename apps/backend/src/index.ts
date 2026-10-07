import { app } from "./app.js";

const PORT = Number(process.env.BACKEND_PORT);

app.listen(PORT, () => {
  console.log(`api listening on port ${PORT}`);
});
