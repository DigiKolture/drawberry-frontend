export interface ToastDataType {
  action: string;
  actionName: string;
  body: any;
}

export interface ToastState {
  visible: boolean;
  message: string;
  type: string;
  data: ToastDataType;
  /** Stays up until its button is used or it's closed (an error with Retry). */
  persistent: boolean;
}
