'use client'

import React from 'react'

export default function ContactFloat() {
    // 💡 填入你的真实 WhatsApp 号码（格式：国家代码+号码，不要加+号）
    const whatsappNumber = "639000000000"

    return (
        <div className="float-container">
            <style jsx>{`
        .float-container {
          position: fixed;
          bottom: 30px;
          right: 20px;
          display: flex;
          flex-direction: column;
          gap: 15px;
          z-index: 9999;
        }
        .float-btn {
          width: 60px;
          height: 60px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 15px rgba(0,0,0,0.2);
          transition: transform 0.3s;
          cursor: pointer;
          text-decoration: none;
        }
        .float-btn:hover { transform: scale(1.1); }
        .whatsapp { background: #25D366; }
        .messenger { background: #0084FF; }
        .icon { width: 32px; height: 32px; filter: brightness(0) invert(1); }
      `}</style>

            {/* WhatsApp 按钮 */}
            <a
                href={`https://wa.me/${whatsappNumber}?text=Hi! I'm interested in your solar products.`}
                target="_blank"
                className="float-btn whatsapp"
                title="Chat on WhatsApp"
            >
                <img src="https://cdn-icons-png.flaticon.com/512/733/733585.png" className="icon" alt="WA" />
            </a>

            {/* Messenger 按钮 - 填入你的 Facebook Page ID */}
            <a
                href="https://m.me/YourPageID"
                target="_blank"
                className="float-btn messenger"
                title="Chat on Messenger"
            >
                <img src="https://cdn-icons-png.flaticon.com/512/5968/5968771.png" className="icon" alt="FB" />
            </a>
        </div>
    )
}