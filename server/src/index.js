import { createApp } from './app.js';
import { config } from './config.js';

createApp().listen(config.port, () => {
  console.log(`Sweety server is running on http://localhost:${config.port}`);
});
