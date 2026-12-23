function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <div className="mgmt-empty">
      {Icon && (
        <span className="mgmt-empty-icon">
          <Icon size={20} />
        </span>
      )}
      <strong>{title}</strong>
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}

export default EmptyState;
