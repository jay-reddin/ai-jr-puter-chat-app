import React, { memo } from 'react';
import { Bot, User } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { TypingIndicator } from './TypingIndicator';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
  model?: string;
}

interface MessageItemProps {
  message: Message;
  displayName: string;
  displayAvatar: string;
  selectedModel: string;
}

export const MessageItem = memo(function MessageItem({
  message,
  displayName,
  displayAvatar,
  selectedModel
}: MessageItemProps) {
  return (
    <div className={`flex flex-col gap-1 animate-fade-in ${message.role === 'user' ? 'items-end' : 'items-start'}`}>
      {message.role === 'assistant' && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground px-1">
          <span>{message.model || selectedModel}</span>
          <span>|</span>
          <span>{message.timestamp.toLocaleTimeString()}</span>
        </div>
      )}
      
      <div className={`flex gap-3 ${message.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
        {message.role === 'assistant' && (
          <div className="flex-none">
            <div className="w-8 h-8 rounded-full bg-gradient-to-r from-primary to-accent flex items-center justify-center">
              <Bot className="h-4 w-4 text-white" />
            </div>
          </div>
        )}
        
        {message.role === 'user' && (
          <div className="flex-none">
            <Avatar className="h-8 w-8">
              {displayAvatar ? (
                <AvatarImage src={displayAvatar} alt={displayName || 'You'} />
              ) : (
                <AvatarFallback>{(displayName || 'Y').charAt(0).toUpperCase()}</AvatarFallback>
              )}
            </Avatar>
          </div>
        )}

        <Card className={`max-w-[85%] sm:max-w-[70%] ${
          message.role === 'user' 
            ? 'bg-gradient-to-r from-primary to-accent text-primary-foreground' 
            : 'bg-card border-border'
        }`}>
          <CardContent className="p-3 sm:p-4">
            <div className="prose prose-sm max-w-none dark:prose-invert text-sm sm:text-base prose-pre:bg-muted prose-pre:border prose-pre:border-border prose-pre:rounded-md prose-pre:p-3 prose-pre:overflow-x-auto prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:text-sm prose-code:font-mono">
              {message.content ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
              ) : (
                message.isStreaming && <TypingIndicator />
              )}
            </div>
            {message.isStreaming && message.content && (
              <div className="mt-2">
                <div className="inline-block w-2 h-4 bg-current animate-pulse" />
              </div>
            )}
          </CardContent>
        </Card>

        {message.role === 'user' && (
          <div className="flex-none">
            <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
              <User className="h-4 w-4" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
});