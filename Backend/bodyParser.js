const express = require("express");

/**
 * Middleware: parse incoming JSON and URL-encoded request bodies.
 */
const bodyParser = [
  express.json(),
  express.urlencoded({ extended: true }),
];

module.exports = bodyParser;
