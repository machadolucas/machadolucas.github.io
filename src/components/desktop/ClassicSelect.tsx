import type { ComponentPropsWithRef } from "react";
import styles from "./classic-select.module.css";

// Keep native option values, keyboard behavior and the platform touch picker.
// The wrapper draws the raised arrow of the closed Win95 combo box.
export default function ClassicSelect({ className, ...props }: ComponentPropsWithRef<"select">) {
  return (
    <span className={className ? `${styles.field} ${className}` : styles.field}>
      <select {...props} />
    </span>
  );
}
