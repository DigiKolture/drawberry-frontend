// Shared by playwright.app.config.ts and the fixtures. 8091 is the UI mockups server.
export const APP_PORT = Number(process.env.APP_TEST_PORT || 8095);
export const APP_ORIGIN = `http://localhost:${APP_PORT}`;

// `.test` never resolves, so even a request that slipped past the fake couldn't reach a
// real backend.
export const FAKE_API_ORIGIN = "http://api.drawberry.test";
export const FAKE_API_URL = `${FAKE_API_ORIGIN}/api/v1`;
