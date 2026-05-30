import express from "express"; /**load express framework */
import cors from "cors"; /* allows unity to talk to backend */
import "dotenv/config"; /*allows values to exist in server */

const app = express(); /*creates express server  */
import sessionsRouter from "./sessions";
import coachRouter from "./coach";


// Middleware
app.use(cors()); /*allow external apps like unity to call api*/
app.use(express.json());/*app can read json body requests*/

// Health check route ==> what server does when someone calls url
app.get("/health", (_req, res) => { /*user is requesting */
  res.json({ ok: true }); // used to confirm server is alive & backend is working
});

app.use("/api/sessions",sessionsRouter);
app.use("api/coach",coachRouter);

const PORT = process.env.PORT || 8080; // use port from .env if it doesn't exist use 8080

app.listen(PORT, () => { //start the server and listen for requests on specific port 8080(api/backend port)
  console.log(`Server running on port ${PORT}`); // print confirmation
});





