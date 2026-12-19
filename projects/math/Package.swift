// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "Yasno",
    platforms: [.macOS(.v14)],
    products: [.executable(name: "Yasno", targets: ["Yasno"]), .executable(name: "CoreChecks", targets: ["CoreChecks"]), .library(name: "LearningCore", targets: ["LearningCore"])],
    targets: [
        .target(name: "LearningCore", resources: [.process("Resources")]),
        .executableTarget(name: "Yasno", dependencies: ["LearningCore"]),
        .executableTarget(name: "CoreChecks", dependencies: ["LearningCore"], path: "Tests/LearningCoreTests")
    ],
    swiftLanguageModes: [.v5]
)
