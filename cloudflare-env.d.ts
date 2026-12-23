declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    CAMPUSPASS_ADMIN_DIGEST?: string;
    BUCKET?: R2Bucket;
  }
}
