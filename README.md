# Tiệm đồ cũ của bà (demo)

Chơi thử: https://long19031995.github.io/tiem-do-cu/

Game sắp xếp và tìm đồ ẩn, làm bằng React và TypeScript.

    npm install
    npm run dev     # chơi thử
    npm test        # test phần luật, chặn dưới 90% coverage
    npm run build   # ra một file dist/index.html

- `src/engine/`: luật chơi thuần TypeScript, không phụ thuộc React. Coverage chỉ đo thư mục này.
- `src/engine/levels.ts`: thông số từng màn và cách tạo màn từ seed.
- `src/engine/room.ts`: phối cảnh song song của căn phòng và chỗ nào được đặt đồ. `src/RoomArt.tsx` vẽ tường, sàn, đồ gỗ, kệ.
- `src/Crate.tsx`: ngăn tủ nổi phía trên.
- `src/engine/camera.ts`: camera kéo, phóng, trôi theo đà, bay tới món. Chỉ có phép tính nên kiểm tra được.
- `src/Hand.tsx`: bàn tay chỉ dẫn. `src/fx.ts`: hạt sáng, bụi, giấy màu trên canvas.
- `src/Shape.tsx`: hình 14 món đồ, dựng từ khối tròn xoay, cầu, trụ, hộp. `src/solid.ts` chiếu các khối đó theo đúng góc nhìn của căn phòng.
- `src/Stage.tsx`: căn phòng, kéo và phóng to. Demo vẽ bằng SVG; bản thật nên thay file này bằng PixiJS.
- `src/Crate.tsx`: ngăn tủ nổi phía trên.
- `src/Shape.tsx`: hình 14 món đồ, dựng từ khối tròn xoay, cầu, trụ, hộp. `src/solid.ts` chiếu các khối đó theo đúng góc nhìn của căn phòng.
