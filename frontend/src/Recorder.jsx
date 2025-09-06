import { useEffect, useRef, useState } from "react";
import * as faceapi from "face-api.js";
import { useReactMediaRecorder } from "react-media-recorder";

function Recorder({ nama, umur }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [bgColor, setBgColor] = useState("rgb(36,36,36)");

  const [statSenyum, setStatSenyum] = useState(false);
  const [statKanan, setStatKanan] = useState(false);
  const [statKiri, setStatKiri] = useState(false);
  const [statMangap, setStatMangap] = useState(false);
  const [misiSelesai, setMisiSelesai] = useState(false);

  const isChangingBgRef = useRef(false);
  const isHappyRef = useRef(false);
  const hasCompletedSequenceRef = useRef(false);
  const hasStartedRecordingRef = useRef(false);
  const hasStoppedRecordingRef = useRef(false);

  const { status, startRecording, stopRecording, mediaBlobUrl } =
    useReactMediaRecorder({ video: true, startOnMount: false });

  const colors = {
    white: "#ffffff",
    green: "#00ff00",
    yellow: "#ffff00",
    blue: "#0000ff",
    red: "#ff0000",
    black: "#000000",
  };

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const changeBackgroundSequence = async () => {
    if (isChangingBgRef.current) return;
    isChangingBgRef.current = true;

    const overlay = document.getElementById("bg-overlay");
    const sequence = ["green", "blue", "red", "yellow", "black", "white"];
    let i = 0;

    while (i < sequence.length) {
      while (!isHappyRef.current) await sleep(200);
      overlay.style.backgroundColor = colors[sequence[i]];
      i++;
      await sleep(1000);
    }

    isChangingBgRef.current = false;
    hasCompletedSequenceRef.current = true;
    setStatSenyum(true);
  };

  const resetMisi = () => {
    setStatSenyum(false);
    setStatKanan(false);
    setStatKiri(false);
    setStatMangap(false);
    setMisiSelesai(false);
    hasCompletedSequenceRef.current = false;
    hasStartedRecordingRef.current = false;
    hasStoppedRecordingRef.current = false;
    setBgColor("rgb(36,36,36)");
    localStorage.removeItem("misiSelesai");
  };

  const uploadVideo = async (blob, nama, umur) => {
    if (!blob) {
      console.log("blob tidak ada");
      return;
    }

    const now = new Date();
    const datetime =
      `${now.getFullYear()}${(now.getMonth() + 1)
        .toString()
        .padStart(2, "0")}${now.getDate().toString().padStart(2, "0")}_` +
      `${now.getHours().toString().padStart(2, "0")}${now
        .getMinutes()
        .toString()
        .padStart(2, "0")}${now.getSeconds().toString().padStart(2, "0")}`;

    const fileName = `${nama}_${umur}_${datetime}.mp4`;
    const formData = new FormData();
    formData.append("video", blob, fileName);

    try {
      const response = await fetch("http://localhost:5000/upload", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      console.log("Upload result:", data);
    } catch (err) {
      console.error("Upload error:", err);
    }
  };

  useEffect(() => {
    const storedMisi = localStorage.getItem("misiSelesai");
    if (storedMisi === "true") {
      setStatSenyum(true);
      setStatKanan(true);
      setStatKiri(true);
      setStatMangap(true);
      setMisiSelesai(true);
      hasCompletedSequenceRef.current = true;
      hasStartedRecordingRef.current = true;
      hasStoppedRecordingRef.current = true;
    }
  }, []);

  const [recordedBlob, setRecordedBlob] = useState(null);

  useEffect(() => {
    if (status === "stopped" && mediaBlobUrl) {
      fetch(mediaBlobUrl)
        .then((r) => r.blob())
        .then((blob) => {
          setRecordedBlob(blob);
          uploadVideo(blob, nama, umur);
        });
    }
  }, [status, mediaBlobUrl]);

  useEffect(() => {
    let intervalId;

    const loadModels = async () => {
      // await faceapi.tf.setBackend("gpu");
      // await faceapi.tf.ready();

      await faceapi.nets.tinyFaceDetector.loadFromUri("/models");
      await faceapi.nets.faceLandmark68Net.loadFromUri("/models");
      await faceapi.nets.faceExpressionNet.loadFromUri("/models");
    };

    const startVideo = async () => {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) videoRef.current.srcObject = stream;
    };

    const detectFaces = async () => {
      if (!videoRef.current || videoRef.current.readyState !== 4) return;

      const detections = await faceapi
        .detectAllFaces(videoRef.current, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceExpressions();

      if (!canvasRef.current) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const displaySize = {
        width: video.videoWidth,
        height: video.videoHeight,
      };
      canvas.width = displaySize.width;
      canvas.height = displaySize.height;

      faceapi.matchDimensions(canvas, displaySize);
      const resized = faceapi.resizeResults(detections, displaySize);
      const context = canvas.getContext("2d");
      context.clearRect(0, 0, canvas.width, canvas.height);
      faceapi.draw.drawDetections(canvas, resized);
      faceapi.draw.drawFaceLandmarks(canvas, resized);

      if (resized.length === 0) return;

      const det = resized[0];
      const expressions = det.expressions;
      const nose = det.landmarks.getNose();
      const leftEye = det.landmarks.getLeftEye();
      const rightEye = det.landmarks.getRightEye();

      isHappyRef.current = expressions.happy > 0.5;

      if (!hasStartedRecordingRef.current && expressions.happy > 0.5) {
        startRecording();
        hasStartedRecordingRef.current = true;
      }

      if (!hasCompletedSequenceRef.current && expressions.happy > 0.5) {
        if (!isChangingBgRef.current) changeBackgroundSequence();
        return;
      }

      if (!hasCompletedSequenceRef.current) return;

      const noseX = nose[3].x;
      const leftEyeX = leftEye[0].x;
      const rightEyeX = rightEye[3].x;
      const center = (leftEyeX + rightEyeX) / 2;

      if (statSenyum && !statKanan && noseX < center - 20) {
        setBgColor(colors.yellow);
        setStatKanan(true);
        return;
      }

      if (statSenyum && statKanan && !statKiri && noseX > center + 20) {
        setBgColor(colors.blue);
        setStatKiri(true);
        return;
      }

      if (
        statSenyum &&
        statKanan &&
        statKiri &&
        !statMangap &&
        expressions.surprised > 0.5
      ) {
        setBgColor(colors.red);
        setStatMangap(true);

        if (!hasStoppedRecordingRef.current && hasStartedRecordingRef.current) {
          stopRecording();
          hasStoppedRecordingRef.current = true;
          setTimeout(() => {
            uploadVideo(mediaBlobUrl, nama, umur);
          }, 1000);
        }

        setMisiSelesai(true);
        localStorage.setItem("misiSelesai", "true");
        return;
      }

      if (!isHappyRef.current && expressions.surprised <= 0.5) {
        setBgColor("rgb(36,36,36)");
      }

      const box = det.detection.box;
      context.font = "16px Arial";
      context.fillStyle = "lime";
      context.fillText(`${nama} (${umur}th)`, box.x, box.y - 5);
    };

    loadModels().then(startVideo);
    intervalId = setInterval(detectFaces, 150);

    return () => clearInterval(intervalId);
  }, [nama, umur, statSenyum, statKanan, statKiri, statMangap]);

  const speakPerintah = (text) => {
    if (!("speechSynthesis" in window)) return;
    const utterance = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    const perintah = getPerintahStatus();
    speakPerintah(perintah);
  }, [statSenyum, statKanan, statKiri, statMangap, misiSelesai]);

  const getPerintahStatus = () => {
    if (isChangingBgRef.current && !statSenyum)
      return "Senyum (sedang memproses warna)";
    if (!statSenyum) return "Senyum";
    if (!statKanan) return "Hadap Kanan";
    if (!statKiri) return "Hadap Kiri";
    if (!statMangap) return "Membuka Mulut";
    if (misiSelesai) return "Misi Selesai, anda bisa meninggalkan web";
    return "Misi Selesai";
  };

  return (
    <>
      <div
        id="bg-overlay"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100vw",
          height: "100vh",
          zIndex: -1,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      />
      <div className="record-container" style={{ backgroundColor: bgColor }}>
        <h2>
          Rekaman Wajah - {nama} ({umur} th)
        </h2>
        <h3>Perintah Saat Ini: {getPerintahStatus()}</h3>
        <p>Status Rekaman: {status}</p>

        <div className="video-container">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            width="640"
            height="480"
            style={{ backgroundColor: "white" }}
          />
          <canvas ref={canvasRef} width="640" height="480" />
        </div>
      </div>
    </>
  );
}

export default Recorder;
