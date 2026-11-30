export default function Blobs() {
  return (
    <div aria-hidden className="absolute inset-0 pointer-events-none overflow-hidden">
      <span className="blob absolute left-[-10%] top-[-200px] w-[820px] h-[620px] rounded-full bg-[#B9C8FF] blur-[90px] opacity-80" style={{ animation: "a1 22s ease-in-out infinite" }} />
      <span className="blob absolute right-[-12%] top-[-120px] w-[760px] h-[600px] rounded-full bg-[#C8F1E4] blur-[90px] opacity-85" style={{ animation: "a2 26s ease-in-out infinite" }} />
      <span className="blob absolute left-[30%] top-[240px] w-[620px] h-[460px] rounded-full bg-[#FFE3B8] blur-[100px] opacity-75" style={{ animation: "a3 30s ease-in-out infinite" }} />
      <span className="blob absolute left-[-5%] top-[1900px] w-[700px] h-[520px] rounded-full bg-[#E4D9FF] blur-[100px] opacity-70" style={{ animation: "a2 28s ease-in-out infinite" }} />
    </div>
  );
}
