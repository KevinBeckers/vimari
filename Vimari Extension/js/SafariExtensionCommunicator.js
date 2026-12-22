var SafariExtensionCommunicator = (function (msgHandler) {
    'use strict'
    var publicAPI = {}

    // Connect the provided message handler to the received messages.
    safari.self.addEventListener("message", msgHandler)

    var sendMessage = function(msgName, userInfo) {
        safari.extension.dispatchMessage(msgName, userInfo)
    }

    publicAPI.requestSettingsUpdate = function() {
        sendMessage("updateSettings", { site: window.location.hostname })
    }
    publicAPI.requestTabForward = function() {
        sendMessage("tabForward")
    }
    publicAPI.requestTabBackward = function() {
        sendMessage("tabBackward")
    }
    publicAPI.requestCloseTab = function () {
        sendMessage("closeTab")
    }
    // Copied by the extension, navigator.clipboard is not available on http pages.
    publicAPI.requestCopy = function (text) {
        sendMessage("copyText", { text: text })
    }
    publicAPI.reportMode = function (mode) {
        sendMessage(mode)
    }
    publicAPI.reportExcluded = function (excluded) {
        sendMessage("excludedState", { excluded: excluded })
    }

    // Return only the public methods.
    return publicAPI;
});
