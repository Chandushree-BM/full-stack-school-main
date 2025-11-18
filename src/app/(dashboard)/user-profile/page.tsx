import { UserProfile } from "@clerk/nextjs";

const UserProfilePage = () => {
  return (
    <div className="flex items-center justify-center min-h-screen bg-lamaSkyLight p-4">
      <UserProfile 
        path="/user-profile"
        routing="path"
        appearance={{
          elements: {
            rootBox: "w-full max-w-4xl",
            card: "shadow-2xl",
          },
        }}
      />
    </div>
  );
};

export default UserProfilePage;
