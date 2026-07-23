import { useState, useRef } from "react";

export default function Canvas() {
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const canvasRef = useRef<HTMLDivElement>(null);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setStartPos({ x: e.clientX - position.x, y: e.clientY - position.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      setPosition({
        x: e.clientX - startPos.x,
        y: e.clientY - startPos.y,
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  return (
    <div 
      className="flex-1 bg-figjam-bg overflow-hidden relative cursor-grab"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <div 
        ref={canvasRef}
        className="absolute inset-0"
        style={{
          transform: `translate(${position.x}px, ${position.y}px)`,
        }}
      >
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern 
              id="grid" 
              width="20" 
              height="20" 
              patternUnits="userSpaceOnUse"
            >
              <path 
                d="M 20 0 L 0 0 0 20" 
                fill="none" 
                stroke="#2d2d2d" 
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>

        <div className="absolute top-1/4 left-1/4 transform -translate-x-1/2 -translate-y-1/2">
          <div className="bg-yellow-400/90 p-4 rounded-lg shadow-xl rotate-2 max-w-xs">
            <p className="text-gray-800 font-medium text-sm">Welcome to FigJam!</p>
            <p className="text-gray-600 text-xs mt-1">Start collaborating with your team</p>
          </div>
        </div>

        <div className="absolute top-1/3 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <div className="bg-figjam-green/90 p-4 rounded-lg shadow-xl -rotate-1 max-w-xs">
            <p className="text-gray-800 font-medium text-sm">Design together</p>
            <p className="text-gray-600 text-xs mt-1">Real-time collaboration</p>
          </div>
        </div>

        <div className="absolute top-1/2 left-3/4 transform -translate-x-1/2 -translate-y-1/2">
          <div className="bg-figjam-purple/90 p-4 rounded-lg shadow-xl rotate-3 max-w-xs">
            <p className="text-white font-medium text-sm">Brainstorm ideas</p>
            <p className="text-purple-200 text-xs mt-1">Visual thinking made easy</p>
          </div>
        </div>

        <div className="absolute top-2/3 left-1/3 transform -translate-x-1/2 -translate-y-1/2">
          <div className="bg-figjam-orange/90 p-4 rounded-lg shadow-xl -rotate-2 max-w-xs">
            <p className="text-gray-800 font-medium text-sm">Plan projects</p>
            <p className="text-gray-600 text-xs mt-1">Organize and prioritize</p>
          </div>
        </div>

        <div className="absolute top-3/4 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <div className="bg-blue-400/90 p-4 rounded-lg shadow-xl rotate-1 max-w-xs">
            <p className="text-gray-800 font-medium text-sm">Share feedback</p>
            <p className="text-gray-600 text-xs mt-1">Leave comments and annotations</p>
          </div>
        </div>
      </div>
    </div>
  );
}