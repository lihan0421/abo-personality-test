'use strict';

const { createApp } = require('./app');

const PORT = Number(process.env.PORT) || 3000;
const app = createApp();

app.listen(PORT, () => {
  console.log(`ABO宇宙人格测试网站已启动：http://localhost:${PORT}`);
});
