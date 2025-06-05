'use client';

import React from 'react';
import Select from 'react-select';
import countryList from 'react-select-country-list';
import { SingleValue } from 'react-select';

type CountryOption = {
  label: string;
  value: string;
};

interface Props {
  value: string;
  onChange: (value: string) => void;
}

const CountrySelect: React.FC<Props> = ({ value, onChange }) => {
  const options = countryList().getData();

  return (
    <div>
      <label className="block mb-1">Country of Residence</label>
      <Select
        options={options}
        value={options.find((option: CountryOption) => option.value === value) || null}
        onChange={(selectedOption: SingleValue<CountryOption>) =>
          onChange(selectedOption ? selectedOption.value : '')
        }
        placeholder="Select your country"
        isClearable
      />
    </div>
  );
};

export default CountrySelect;
