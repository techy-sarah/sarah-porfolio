import React from "react";
import "@fontsource/dela-gothic-one/latin-400.css";
import "@fontsource-variable/schibsted-grotesk/wght.css";
import "../styles.css";
import "./blog.css";
import { mount } from "../mount.jsx";
import Blog from "./Blog.jsx";

const path = location.pathname.replace(/(index)?(\.html)?$/, "");
const slug = path.startsWith("/blog") ? decodeURIComponent(path.replace(/^\/blog\/?|\/$/g, "")) : "missing";

mount(<Blog slug={slug} />);
