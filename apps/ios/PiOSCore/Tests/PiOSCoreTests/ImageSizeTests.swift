import XCTest
@testable import PiOSCore

final class ImageSizeTests: XCTestCase {
    func testReadsPngHeader() {
        // 1x1 PNG, then the size patched to 480x360.
        var bytes = [UInt8](Data(base64Encoded: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==")!)
        bytes.replaceSubrange(16..<24, with: [0, 0, 1, 0xE0, 0, 0, 1, 0x68])
        let image = ImageContent(data: Data(bytes).base64EncodedString(), mimeType: "image/png")
        XCTAssertEqual(image.pixelSize?.width, 480)
        XCTAssertEqual(image.pixelSize?.height, 360)
    }

    func testReadsJpegFrameAfterMetadata() {
        // SOI, an APP0 segment, then SOF0 with height 200 and width 300.
        let bytes: [UInt8] = [0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x04, 0x00, 0x00,
                              0xFF, 0xC0, 0x00, 0x11, 0x08, 0x00, 0xC8, 0x01, 0x2C, 0x03, 0x00, 0x00]
        let image = ImageContent(data: Data(bytes).base64EncodedString(), mimeType: "image/jpeg")
        XCTAssertEqual(image.pixelSize?.width, 300)
        XCTAssertEqual(image.pixelSize?.height, 200)
    }

    func testPrefersReportedSizeAndRejectsUnknownFormats() {
        XCTAssertEqual(ImageContent(data: "", mimeType: "image/png", ref: "r", width: 10, height: 20).pixelSize?.height, 20)
        XCTAssertNil(ImageContent(data: "AAAA", mimeType: "image/webp").pixelSize)
        XCTAssertNil(ImageContent(data: "not base64!", mimeType: "image/png").pixelSize)
    }
}
