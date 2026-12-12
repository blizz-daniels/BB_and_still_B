import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { IndexedDbDocumentStore } from "../engine/persistence/indexed-db-document-store";
import { MainMenu } from "../ui/main-menu";
import { createSettingsService } from "./settings";
import "../ui/main-menu.css";

const element = document.getElementById("root");
if (!element) throw new Error("Application root is missing");

const settingsService = createSettingsService(new IndexedDbDocumentStore("bb-and-still-b"));
createRoot(element).render(
  <StrictMode>
    <MainMenu settingsService={settingsService} />
  </StrictMode>,
);

