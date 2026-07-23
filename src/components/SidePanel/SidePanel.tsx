import { MessageSquare, Plus, User, MoreHorizontal } from "lucide-react";

const comments = [
  { id: 1, user: "Alice", avatar: "A", content: "Let's discuss the main feature", time: "2h ago", color: "bg-figjam-purple" },
  { id: 2, user: "Bob", avatar: "B", content: "I think we should prioritize this", time: "1h ago", color: "bg-figjam-green" },
  { id: 3, user: "Charlie", avatar: "C", content: "Great idea! Let me review", time: "30m ago", color: "bg-figjam-orange" },
];

export default function SidePanel() {
  return (
    <div className="w-72 bg-figjam-toolbar flex flex-col h-full">
      <div className="p-4 border-b border-figjam-sidebar">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <MessageSquare size={18} className="text-figjam-purple" />
            <h3 className="text-sm font-medium text-figjam-text">Comments</h3>
          </div>
          <button className="w-8 h-8 rounded-lg flex items-center justify-center text-figjam-textSecondary hover:bg-figjam-sidebar hover:text-figjam-text transition-all duration-200" aria-label="Add comment">
            <Plus size={18} />
          </button>
        </div>
        
        <div className="relative">
          <input
            type="text"
            placeholder="Search comments..."
            className="w-full px-3 py-2 bg-figjam-sidebar border border-transparent rounded-lg text-sm text-figjam-text placeholder-figjam-textSecondary focus:outline-none focus:border-figjam-purple transition-colors"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {comments.map((comment) => (
          <div key={comment.id} className="bg-figjam-sidebar rounded-lg p-3">
            <div className="flex items-start gap-3">
              <div className={`w-8 h-8 rounded-full ${comment.color} flex items-center justify-center text-white text-sm font-medium`}>
                <User size={16} />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-figjam-text">{comment.user}</span>
                  <span className="text-xs text-figjam-textSecondary">{comment.time}</span>
                </div>
                <p className="text-sm text-figjam-textSecondary">{comment.content}</p>
                <button className="mt-2 text-xs text-figjam-purple hover:text-figjam-purple/80 transition-colors flex items-center gap-1">
                  Reply
                  <Plus size={12} />
                </button>
              </div>
              <button className="w-6 h-6 rounded flex items-center justify-center text-figjam-textSecondary hover:bg-figjam-bg hover:text-figjam-text transition-all duration-200" aria-label="More options">
                <MoreHorizontal size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 border-t border-figjam-sidebar">
        <button className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-figjam-sidebar hover:bg-figjam-bg rounded-lg text-sm text-figjam-textSecondary hover:text-figjam-text transition-all duration-200" aria-label="Create new comment">
          <Plus size={16} />
          <span>Create new comment</span>
        </button>
      </div>
    </div>
  );
}