import { useContext } from "react";
import { SmartStockContext } from "./SmartStockContext";

export function useSmartStock() {
  const value = useContext(SmartStockContext);
  if (!value) {
    throw new Error("useSmartStock must be used inside <SmartStockProvider>.");
  }
  return value;
}
