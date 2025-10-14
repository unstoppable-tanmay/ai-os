import React from "react";

const Main = () => {
  // electron-app/src/backgroundClient.js
  async function getServiceStatus() {
    try {
      const res = await fetch("http://localhost:4000/status");
      return await res.json();
    } catch (err) {
      console.error("Service not available", err);
      return null;
    }
  }

  return (
    <div className="w-screen h-screen bg-white rounded-md overflow-hidden">
      <div className="nav drag-region w-full h-[25px] bg-red-400"></div>
      <button onClick={getServiceStatus}>click</button>
    </div>
  );
};

export default Main;
