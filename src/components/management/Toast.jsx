import { CircleCheck, AlertTriangle } from "lucide-react";

function Toast({ feedback }) {
  if (!feedback) return null;
  const Icon = feedback.type === "error" ? AlertTriangle : CircleCheck;

  return (
    <div className={`mgmt-toast ${feedback.type}`} role="status" key={feedback.key}>
      <Icon size={16} />
      {feedback.message}
    </div>
  );
}

export default Toast;
