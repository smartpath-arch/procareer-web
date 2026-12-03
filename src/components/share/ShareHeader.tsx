import Image from "next/image";

type ShareHeaderProps = {
  title: string;
  description: string;
  instruction: string;
};

export default function ShareHeader({
  title,
  description,
  instruction,
}: ShareHeaderProps) {
  return (
    <header className="bg-white rounded-2xl shadow-md p-6">
      <div className="flex gap-4 items-start">
        <Image
          src="/assets/icon/iconprocareer.svg"
          alt="Procareer Logo"
          width={100}
          height={100}
          className="flex-none w-12 h-auto sm:w-16 md:w-20"
        />
        <div className="flex-1 min-w-0 break-words">
          <p className="text-sm text-gray-600 tracking-wide">
            PROCAREER POSTER MISSION
          </p>
          <h1 className="text-2xl text-gray-600 font-bold mt-1">{title}</h1>
          {description && <p className="mt-3 text-gray-600">{description}</p>}
        </div>
      </div>

      <p className="mt-4 text-gray-700">{instruction}</p>
    </header>
  );
}
