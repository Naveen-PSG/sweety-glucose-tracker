import { createApp } from './app.js';
import { config } from './config.js';

createApp().listen(config.port, (err) => {
  if (err) throw err; // for example, the port is already in use
  console.log(`Sweety server is running on http://localhost:${config.port}`);
});
