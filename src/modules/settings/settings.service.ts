import { Injectable } from "@nestjs/common";

@Injectable()
export class SettingsService {
  getAppSettings() {
    return {
      environment: "staging",
      version: "0.0.1",
    };
  }
}
