declare module 'react-native-config' {
  export interface NativeConfig {
    KAKAO_NATIVE_APP_KEY: string;
    NAVER_CLIENT_ID: string;
    NAVER_CLIENT_SECRET: string;
    GOOGLE_WEB_CLIENT_ID: string;
    API_BASE_URL: string;
    /** Android BuildConfig 필드(build.gradle versionName). iOS 에는 없다. */
    VERSION_NAME?: string;
  }

  export const Config: NativeConfig;
  export default Config;
}
