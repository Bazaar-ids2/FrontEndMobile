declare module "expo-status-bar" {
  import * as React from "react";
  export type StatusBarStyle = 'auto' | 'inverted' | 'light' | 'dark';
  export type StatusBarAnimation = 'none' | 'fade' | 'slide';
  export interface StatusBarProps {
    style?: StatusBarStyle;
    animated?: boolean;
    hidden?: boolean;
    hideTransitionAnimation?: StatusBarAnimation;
    backgroundColor?: string;
  }
  export class StatusBar extends React.Component<StatusBarProps> {}
  export function setStatusBarStyle(style: StatusBarStyle): void;
  export function setStatusBarHidden(hidden: boolean, animation: StatusBarAnimation): void;
}
