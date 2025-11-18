"use client";

import { useUser } from "@clerk/nextjs";
import { useState, useEffect } from "react";
import Image from "next/image";

type Message = {
  id: number;
  sender: string;
  subject: string;
  preview: string;
  body?: string;
  time: string;
  read: boolean;
  avatar: string;
};

type Recipient = {
  id: string;
  name: string;
  role: string;
};

const MessagesPage = () => {
  const { user } = useUser();
  const role = user?.publicMetadata?.role as string;

  const [messages, setMessages] = useState<Message[]>([]);
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [showCompose, setShowCompose] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  // Form state
  const [selectedRecipient, setSelectedRecipient] = useState<Recipient | null>(null);
  const [subject, setSubject] = useState("");
  const [messageBody, setMessageBody] = useState("");

  // Fetch messages
  useEffect(() => {
    const fetchMessages = async () => {
      try {
        setLoading(true);
        const response = await fetch("/api/messages");
        if (response.ok) {
          const data = await response.json();
          setMessages(data.messages || []);
        }
      } catch (error) {
        console.error("Failed to fetch messages:", error);
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchMessages();
    }
  }, [user]);

  // Fetch recipients when compose is opened
  useEffect(() => {
    const fetchRecipients = async () => {
      try {
        console.log("Fetching recipients for role:", role);
        const response = await fetch("/api/messages/recipients");
        console.log("Recipients response status:", response.status);
        if (response.ok) {
          const data = await response.json();
          console.log("Recipients data:", data);
          setRecipients(data.recipients || []);
        } else {
          const errorText = await response.text();
          console.error("Failed to fetch recipients:", errorText);
          alert("Failed to load recipients. Please try again.");
        }
      } catch (error) {
        console.error("Failed to fetch recipients:", error);
        alert("Error loading recipients. Please check console.");
      }
    };

    if (showCompose && user) {
      fetchRecipients();
    }
  }, [showCompose, user, role]);

  const handleMessageClick = async (message: Message) => {
    setSelectedMessage(message);
    
    // Mark as read if unread
    if (!message.read) {
      try {
        const response = await fetch(`/api/messages/${message.id}`, {
          method: "PATCH",
        });
        
        if (response.ok) {
          // Update local state
          setMessages(messages.map(m => 
            m.id === message.id ? { ...m, read: true } : m
          ));
        }
      } catch (error) {
        console.error("Failed to mark message as read:", error);
      }
    }
  };

  const handleSendMessage = async () => {
    if (!selectedRecipient || !subject.trim() || !messageBody.trim()) {
      alert("Please fill in all fields");
      return;
    }

    try {
      setSending(true);
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          recipientId: selectedRecipient.id,
          recipientRole: selectedRecipient.role,
          subject,
          messageBody,
        }),
      });

      if (response.ok) {
        alert("Message sent successfully!");
        setShowCompose(false);
        setSelectedRecipient(null);
        setSubject("");
        setMessageBody("");
        
        // Refresh messages
        const messagesResponse = await fetch("/api/messages");
        if (messagesResponse.ok) {
          const data = await messagesResponse.json();
          setMessages(data.messages || []);
        }
      } else {
        alert("Failed to send message");
      }
    } catch (error) {
      console.error("Error sending message:", error);
      alert("Error sending message");
    } finally {
      setSending(false);
    }
  };

  const handleDeleteMessage = async (messageId: number) => {
    if (!confirm("Are you sure you want to delete this message?")) {
      return;
    }

    try {
      const response = await fetch(`/api/messages/${messageId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setMessages(messages.filter(m => m.id !== messageId));
        setSelectedMessage(null);
        alert("Message deleted");
      } else {
        alert("Failed to delete message");
      }
    } catch (error) {
      console.error("Error deleting message:", error);
      alert("Error deleting message");
    }
  };

  const unreadCount = messages.filter(m => !m.read).length;

  return (
    <div className="flex-1 p-4 flex flex-col gap-4">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Messages</h1>
          <p className="text-sm text-gray-500 mt-1">
            {unreadCount} unread message{unreadCount !== 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={() => setShowCompose(true)}
          className="bg-lamaPurple text-white px-6 py-2 rounded-md hover:bg-opacity-90 transition-all flex items-center gap-2"
        >
          <Image src="/message.png" alt="" width={16} height={16} className="invert" />
          New Message
        </button>
      </div>

      {/* COMPOSE MESSAGE MODAL */}
      {showCompose && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl mx-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">Compose New Message</h2>
              <button
                onClick={() => {
                  setShowCompose(false);
                  setSelectedRecipient(null);
                  setSubject("");
                  setMessageBody("");
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">To:</label>
                <select
                  value={selectedRecipient?.id || ""}
                  onChange={(e) => {
                    const recipient = recipients.find(r => r.id === e.target.value);
                    console.log("Selected recipient:", recipient);
                    setSelectedRecipient(recipient || null);
                  }}
                  className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lamaPurple"
                >
                  <option value="">Select recipient...</option>
                  {recipients.length === 0 ? (
                    <option value="" disabled>Loading recipients...</option>
                  ) : (
                    recipients.map((recipient) => (
                      <option key={recipient.id} value={recipient.id}>
                        {recipient.name} ({recipient.role})
                      </option>
                    ))
                  )}
                </select>
                {recipients.length === 0 && showCompose && (
                  <p className="text-xs text-orange-500 mt-1">
                    No recipients available. Please ensure users exist in the system.
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Subject:</label>
                <input
                  type="text"
                  placeholder="Message subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lamaPurple"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Message:</label>
                <textarea
                  rows={6}
                  placeholder="Type your message here..."
                  value={messageBody}
                  onChange={(e) => setMessageBody(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lamaPurple"
                ></textarea>
              </div>
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => {
                    setShowCompose(false);
                    setSelectedRecipient(null);
                    setSubject("");
                    setMessageBody("");
                  }}
                  className="px-4 py-2 bg-gray-200 rounded-md hover:bg-gray-300 transition-colors"
                  disabled={sending}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSendMessage}
                  disabled={sending}
                  className="px-4 py-2 bg-lamaPurple text-white rounded-md hover:bg-opacity-90 transition-colors disabled:opacity-50"
                >
                  {sending ? "Sending..." : "Send Message"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MESSAGES CONTENT */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 flex-1">
        {/* MESSAGE LIST */}
        <div className="xl:col-span-1 bg-white rounded-md shadow-md overflow-hidden">
          <div className="p-4 border-b">
            <input
              type="text"
              placeholder="Search messages..."
              className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-lamaPurple text-sm"
            />
          </div>
          <div className="overflow-y-auto" style={{ maxHeight: "calc(100vh - 300px)" }}>
            {loading ? (
              <div className="p-8 text-center text-gray-500">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-lamaPurple mx-auto mb-2"></div>
                Loading messages...
              </div>
            ) : messages.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <Image
                  src="/message.png"
                  alt=""
                  width={48}
                  height={48}
                  className="mx-auto mb-4 opacity-30"
                />
                <p>No messages yet</p>
                <p className="text-xs mt-2">Click "New Message" to start a conversation</p>
              </div>
            ) : (
              messages.map((message) => (
                <div
                  key={message.id}
                  onClick={() => handleMessageClick(message)}
                  className={`p-4 border-b cursor-pointer hover:bg-gray-50 transition-colors ${
                    selectedMessage?.id === message.id ? "bg-lamaSkyLight" : ""
                  } ${
                    !message.read ? "bg-blue-50" : ""
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-lamaPurple text-white flex items-center justify-center font-semibold flex-shrink-0">
                      {message.avatar}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className={`font-medium truncate ${
                          !message.read ? "font-bold" : ""
                        }`}>
                          {message.sender}
                        </p>
                        {!message.read && (
                          <span className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0"></span>
                        )}
                      </div>
                      <p className={`text-sm truncate mb-1 ${
                        !message.read ? "font-semibold text-gray-900" : "text-gray-700"
                      }`}>
                        {message.subject}
                      </p>
                      <p className="text-xs text-gray-500 truncate">{message.preview}</p>
                      <p className="text-xs text-gray-400 mt-1">{message.time}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* MESSAGE DETAIL */}
        <div className="xl:col-span-2 bg-white rounded-md shadow-md">
          {selectedMessage ? (
            <div className="h-full flex flex-col">
              {/* Message Header */}
              <div className="p-6 border-b">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-lamaPurple text-white flex items-center justify-center font-semibold text-lg">
                    {selectedMessage.avatar}
                  </div>
                  <div className="flex-1">
                    <h2 className="text-xl font-bold mb-1">{selectedMessage.subject}</h2>
                    <p className="text-sm text-gray-600">
                      From: <span className="font-medium">{selectedMessage.sender}</span>
                    </p>
                    <p className="text-xs text-gray-400 mt-1">{selectedMessage.time}</p>
                  </div>
                  <div className="flex gap-2">
                    <button className="p-2 hover:bg-gray-100 rounded-md transition-colors">
                      <Image src="/delete.png" alt="Delete" width={20} height={20} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Message Body */}
              <div className="flex-1 p-6 overflow-y-auto">
                <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                  {selectedMessage.body || selectedMessage.preview}
                </p>
              </div>

              {/* Reply Section */}
              <div className="p-6 border-t bg-gray-50">
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      // Set up reply
                      setSelectedRecipient({
                        id: "", // We don't have sender ID in the message object
                        name: selectedMessage.sender,
                        role: "teacher", // This should come from the message
                      });
                      setSubject(`Re: ${selectedMessage.subject}`);
                      setShowCompose(true);
                    }}
                    className="bg-lamaPurple text-white px-6 py-2 rounded-md hover:bg-opacity-90 transition-all"
                  >
                    Reply
                  </button>
                  <button
                    onClick={() => handleDeleteMessage(selectedMessage.id)}
                    className="bg-red-500 text-white px-6 py-2 rounded-md hover:bg-opacity-90 transition-all"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-400">
              <div className="text-center">
                <Image
                  src="/message.png"
                  alt=""
                  width={64}
                  height={64}
                  className="mx-auto mb-4 opacity-30"
                />
                <p className="text-lg">Select a message to view</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessagesPage;
