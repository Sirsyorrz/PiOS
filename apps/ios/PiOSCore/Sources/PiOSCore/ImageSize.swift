import Foundation

extension ImageContent {
    /// Enough base64 to reach a JPEG's frame header past typical metadata.
    private static let headerChars = 87_384

    /// Pixel size: the reported one, else read from the inline bytes' header
    /// for the formats agents produce. Lets a row reserve an image's space
    /// before it is decoded, so the row does not grow under the reader.
    public var pixelSize: (width: Double, height: Double)? {
        if let width, let height, width > 0, height > 0 { return (width, height) }
        guard let format = Self.format(mimeType), !data.isEmpty else { return nil }
        let head = data.prefix(format == "jpeg" ? Self.headerChars : 32)
        let usable = head.count - head.count % 4
        guard let bytes = Data(base64Encoded: String(head.prefix(usable)), options: .ignoreUnknownCharacters)
        else { return nil }
        guard let size = Self.readSize(format, [UInt8](bytes)), size.width > 0, size.height > 0 else { return nil }
        return size
    }

    private static func format(_ mimeType: String) -> String? {
        switch mimeType.lowercased() {
        case "image/png": return "png"
        case "image/gif": return "gif"
        case "image/jpeg", "image/jpg": return "jpeg"
        default: return nil
        }
    }

    private static func readSize(_ format: String, _ b: [UInt8]) -> (width: Double, height: Double)? {
        func be16(_ i: Int) -> Int { Int(b[i]) << 8 | Int(b[i + 1]) }
        func be32(_ i: Int) -> Int { be16(i) << 16 | be16(i + 2) }
        switch format {
        case "png":
            guard b.count >= 24, b[12] == 0x49, b[13] == 0x48 else { return nil }
            return (Double(be32(16)), Double(be32(20)))
        case "gif":
            guard b.count >= 10 else { return nil }
            return (Double(Int(b[6]) | Int(b[7]) << 8), Double(Int(b[8]) | Int(b[9]) << 8))
        default:
            // JPEG: walk the segments to the first start-of-frame.
            guard b.count >= 2, b[0] == 0xFF, b[1] == 0xD8 else { return nil }
            var i = 2
            while i + 9 < b.count {
                guard b[i] == 0xFF else { return nil }
                let marker = b[i + 1]
                if marker == 0xFF {
                    i += 1
                    continue
                }
                let isFrame = (0xC0...0xCF).contains(marker) && marker != 0xC4 && marker != 0xC8 && marker != 0xCC
                if isFrame { return (Double(be16(i + 7)), Double(be16(i + 5))) }
                i += 2 + be16(i + 2)
            }
            return nil
        }
    }
}
