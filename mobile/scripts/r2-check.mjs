// Checks that the R2 keys in .env can reach both buckets: npm run r2:check
import { AwsClient } from 'aws4fetch';

const env = (n) => process.env[n]?.trim() ?? '';
const account = env('R2_ACCOUNT_ID');
if (!account || !env('R2_ACCESS_KEY_ID') || !env('R2_SECRET_ACCESS_KEY')) {
  console.error('Fill R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY in .env first.');
  process.exit(1);
}
const r2 = new AwsClient({ accessKeyId: env('R2_ACCESS_KEY_ID'), secretAccessKey: env('R2_SECRET_ACCESS_KEY'), service: 's3', region: 'auto' });
let failed = false;
for (const bucket of [env('R2_AUDIO_BUCKET_NAME') || 'sh-maxamednur-media', env('R2_FILES_BUCKET_NAME') || 'sh-maxamednur']) {
  const res = await r2.fetch(`https://${account}.r2.cloudflarestorage.com/${bucket}?list-type=2&max-keys=1`);
  console.log(`${res.ok ? 'OK  ' : 'FAIL'} ${bucket} (HTTP ${res.status})`);
  failed ||= !res.ok;
}
process.exit(failed ? 1 : 0);
