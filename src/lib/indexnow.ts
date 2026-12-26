export const INDEXNOW_KEY = "e7cf0618f308618dd08ecd19d3eb0cec";
export const INDEXNOW_HOST = "thelastencore.com";
export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";

export function indexNowKeyLocation(): string {
  return `https://${INDEXNOW_HOST}/${INDEXNOW_KEY}.txt`;
}
