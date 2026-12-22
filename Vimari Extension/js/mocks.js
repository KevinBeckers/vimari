var safari = {
    self: {
        tab: {
            dispatchMessage: function () {},
        },
        addEventListener: function () {},
    }
};
window.safari = safari;

window.extensionCommunicatorMock = {
  requestSettingsUpdate: function () {},
  requestCopy: jest.fn(),
  requestTabForward: jest.fn(),
  requestRememberFind: jest.fn(),
  requestTabList: jest.fn(),
  requestActivateTab: jest.fn(),
  reportMode: jest.fn(),
  reportExcluded: jest.fn(),
};
global.SafariExtensionCommunicator = function () {
  return window.extensionCommunicatorMock;
};
