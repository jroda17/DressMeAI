function LoadingSpinner({ text }) {
  return (
    <div className="flex min-h-[180px] flex-col items-center justify-center gap-3 text-center">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-gray-700 border-t-white" />
      <p className="text-sm text-gray-300">{text}</p>
    </div>
  );
}

export default LoadingSpinner;
