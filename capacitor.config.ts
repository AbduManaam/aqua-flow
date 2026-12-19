import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.aquaflow.store',
  appName: 'Aqua Flow',
  webDir: 'dist/mobile',
  plugins: { PushNotifications: { presentationOptions: ['alert', 'sound'] } },
}
export default config
