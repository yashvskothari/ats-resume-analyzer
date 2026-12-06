import { app } from "./app";
import { env } from "./config/env";
import { getStore } from "./store";

// Start server
getStore();

app.listen(env.PORT, () => {
  console.log("--------------------------------------");
  console.log("       ATS.Lens Backend Started       ");
  console.log("--------------------------------------");
  console.log(`Server: http://localhost:${env.PORT}`);
  console.log(`Health: http://localhost:${env.PORT}/api/health`);
  console.log(`Resume: http://localhost:${env.PORT}/api/v1/resume/parse`);
  console.log(`Analyze: http://localhost:${env.PORT}/api/v1/analyze`);
  console.log(`Environment: ${env.NODE_ENV}`);
  console.log("--------------------------------------");
});
