declare const __KATA_API_URL__: string | undefined;
declare const __KATA_GOOGLE_CLIENT_ID__: string | undefined;

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleIdConfiguration {
  client_id: string;
  callback: (response: GoogleCredentialResponse) => void | Promise<void>;
}

interface GoogleIdApi {
  initialize(configuration: GoogleIdConfiguration): void;
  renderButton(element: HTMLElement, options: {
    theme: string;
    size: string;
    type: string;
    text: string;
    shape: string;
    width: number;
  }): void;
  prompt(): void;
}

interface Window {
  google?: {
    accounts?: {
      id?: GoogleIdApi;
    };
  };
}
